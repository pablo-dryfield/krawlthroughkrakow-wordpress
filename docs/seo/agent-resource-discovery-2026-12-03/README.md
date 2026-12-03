# Agent-resource discovery response

The owner asks to resolve PageSpeed's “ARD manifest is invalid” error. The public audit attempted to parse an HTML document as JSON. Direct current requests to the production and staging ARD paths return a WordPress HTML 404 page. No ARD link or Agentmap directive is advertised, and the legacy discovery path is also absent.

Publish the small static manifest at `/.well-known/ard.json`, first under staging's own path and then at the production origin. Its empty `entries` list truthfully declares that KTK currently publishes no callable AI tools. The [ARD manifest schema](https://raw.githubusercontent.com/ards-project/ard-spec/main/spec/schemas/ard-entry.schema.json) permits an empty list. This adds no invented MCP/A2A service, runtime loader, SDK, booking endpoint or form annotation. Publishing future entries requires an actual reviewed resource.

Validate the file with Lighthouse 13.6's own ARD conformance validator and audit, then verify the hosted status, JSON content type, exact bytes and ordinary WordPress routes. Preserve any existing `.well-known` files, especially hosting certificate challenges. No robots, DNS, Cloudflare rules, consent, forms, commerce, page markup or wording change.

This checkpoint is a local candidate. Staging/production publication, direct HTTP verification and a fresh Agentic Browsing audit are pending. It adds no verified delivery or roadmap revision yet. Consent delivery108/production release5 and PR160 retain their separate source-closure scope.
