# Adding to the list

A wrong line can send someone to a fake, so every line needs proof from the maker.

1. Add an entry to `data/list.json`.
2. Give every source its own `evidence`: an https page **the maker controls** that names that exact source. Their own website is best. Their GitHub repository also counts if their website links to it. A directory such as skills.sh, a blog post or an AI answer does not count.
3. Run `npm test` and `npm run check-evidence -- --show`. The second one prints the text around each source it found.
4. Open a pull request with one maker per request. Say if you work for the maker.

A person opens every evidence link before merging. The automatic check only shows that the page mentions the source, not who owns the page.

## Which names fit

- Names that point to one maker, such as `vercel-react-best-practices`.
- Not general names such as `commit` or `pdf`. Several makers use those honestly, so they would only cause false alarms.
- A maker with many skills: add the names that contain the product, such as `twilio-verify`. The rest is recognised through the GitHub organization.
- If two makers both publish a name, list both sources, and give the second one its own `publisher`.

## Sources

`github:owner/repo`, `npm:package`, `pypi:package` or `host:mcp.example.com`, in lower case.

## Found a mistake?

A wrong `OK` is the worst kind. Please open an issue and link the maker's own page.
