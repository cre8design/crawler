import { program } from "commander"
import { crawl } from "~/crawler.js"

program
	.command("crawl")
	.description("Crawl URL")
	.argument<string>("<url>", "URL", val => val as string)
	.action(async (url: string) => {
		const links = await crawl({
			url
		})

		console.log("link")
		for (const link of links) {
			console.log(link.replace(url, ""))
		}
	})
