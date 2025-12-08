import axios from "axios"
import * as cheerio from "cheerio"
import { wrap } from "./golike.js"
import { request } from "http"

async function timeout(ms: number = 100) {
	await new Promise(resolve => setTimeout(resolve, 1000))
}

function logInfo(input: string) {
	console.error("\x1b[33m" + input + "\x1b[0m")
}

export async function compare(props: {
	a: string
	b: string
	debounceMs?: number
}) {
	const { debounceMs = 0 } = props

	const aUrl = new URL(props.a)
	const bUrl = new URL(props.b)
	const aHost = "https://" + aUrl.hostname + "/"
	const bHost = "https://" + bUrl.hostname + "/"
	const queue = new Set<string>([aUrl.toString()])
	const missing = new Set<string>()

	const iterator = queue.values()
	let entry = iterator.next()
	let depth = 0 // Counter just for logging

	while (entry.done === false) {
		const url = entry.value
		depth++

		// Log info
		logInfo(``)
		logInfo(`Crawling: "${url}"`)
		logInfo(`Pager: ${depth}/${queue.size}`)
		logInfo(`Output: ${missing.size}`)
		logInfo(`Start in: ${debounceMs}ms`)
		await timeout(debounceMs)

		// Make Request
		const [response, responseErr] = await wrap(axios.get(url.toString()))
		if (responseErr !== null) {
			console.error(
				`Error crawling ${url.toString()}`,
				responseErr instanceof Error ? responseErr.message : responseErr
			)
			entry = iterator.next()
			continue
		}

		// Validate response
		const contentType = response.headers["content-type"]

		if (
			!contentType ||
			typeof contentType !== "string" ||
			!contentType.includes("text/html") ||
			typeof response.data !== "string"
		) {
			console.error(
				`Skipping non-HTML content at ${url.toString()}: ${response.headers["content-type"]}`
			)
			entry = iterator.next()
			continue
		}

		// Make corresponding request
		const dest = response.request.res.responseUrl.replace(aHost, bHost)
		logInfo(`Comparing: "${dest}"`)
		const [bResponse, bResponseErr] = await wrap(axios.get(dest))
		if (bResponseErr !== null || bResponse.status !== 200) {
			console.error(`Missing page at ${dest}`)
			missing.add(dest)
		}

		// Add to queue
		const $ = cheerio.load(response.data)

		const elements = [
			...$("link[rel='canonical']"),
			...$("link[rel='alternate']"),
			...$("a[href]")
		]

		for (const element of elements) {
			let next = $(element).attr("href")
			if (next === undefined) {
				continue
			}

			if (
				next.startsWith("tel:") ||
				next.startsWith("mailto:") ||
				next.startsWith("file:")
			) {
				continue
			}

			if (!next.startsWith("http")) {
				next = aHost + next.replace(/^\//, "")
			}

			if (!next.startsWith(aHost)) {
				continue
			}

			if (!queue.has(next)) {
				queue.add(next)
			}
		}

		entry = iterator.next()
	}

	return missing
}
