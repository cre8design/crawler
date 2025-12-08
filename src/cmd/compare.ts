import { program } from "commander"
import { compare } from "~/compare.js"
import { crawl } from "~/crawler.js"

program
	.command("compare")
	.description("Crawl URL")
	.argument<string>("<a>", "URL", val => val as string)
	.argument<string>("<b>", "URL", val => val as string)
	.action(async (a: string, b: string) => {
		const links = await compare({
			a,
			b
		})

		console.log("link")
		for (const link of links) {
			console.log(link)
		}
	})
