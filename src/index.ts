import { program } from "commander"
import * as process from "process"

// Setup CLI
program.name("crawler").description("CLI for Crawler").version("0.0.1")

// Import commands
import "~/cmd/crawl"
import "~/cmd/compare"

// Parse Args
program.parse(process.argv)
