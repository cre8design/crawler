import axios from "axios"
import * as cheerio from "cheerio"
import { wrap } from "./golike.js"

async function timeout(ms: number = 100) {
	await new Promise(resolve => setTimeout(resolve, 1000))
}

function logInfo(input: string) {
	console.error("\x1b[33m" + input + "\x1b[0m")
}

export async function crawl(props: { url: string; debounceMs?: number }) {
	const { debounceMs = 0 } = props

	const baseUrl = new URL(props.url)
	const host = "https://" + baseUrl.hostname + "/"
	const queue = new Set<string>([baseUrl.toString()])
	const result = new Set<string>()

	const iterator = queue.values()
	let entry = iterator.next()
	let depth = 0 // Counter just for logging

	while (entry.done === false) {
		const url = entry.value
		depth++

		// Log info
		logInfo(`Crawling: "${url}"`)
		logInfo(`Pager: ${depth}/${queue.size}`)
		logInfo(`Output: ${result.size}`)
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

		// Add to result
		result.add(response.request.res.responseUrl)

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
				next = host + next.replace(/^\//, "")
			}

			if (!next.startsWith(host)) {
				continue
			}

			if (!queue.has(next)) {
				queue.add(next)
			}
		}

		entry = iterator.next()
	}

	return result
}
