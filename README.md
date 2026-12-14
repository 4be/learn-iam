# Learn IAM

A visual, mobile-friendly guide to Identity & Access Management for engineers, with a focus on how IdPs like **ForgeRock (PingAM / PingIDM / PingDS / PingGateway)** and **Ping (PingFederate / PingAccess / DaVinci)** work.

**Live site:** https://4be.github.io/learn-iam/

## Sections
1. **Concept**: the four questions, identity, AuthN/AuthZ, federation, protocols, tokens, lifecycle
2. **Architecture**: reference architecture, inside the IdP, product map (ForgeRock ↔ Ping ↔ Okta), OIDC login sequence, journeys, sessions, PEP/PDP, deployment
3. **Core concepts**: 16 must-know topics, each with a "you know it when…" check
4. **Use cases**: 9 banking scenarios with journey diagrams, ForgeRock and Ping implementations, and pitfalls
5. **Quiz**: 48 questions, runs fully in the browser (no API), progress saved in `localStorage`

## Run locally
Plain static files, no build step:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Edit content
- Core concepts and use cases: `js/content.js`
- Quiz questions: `js/quiz-data.js`
- Concept and architecture pages: `index.html`
