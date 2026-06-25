# BanuApiTest

## Overview

`BanuApiTest` is an API endpoint built in this repository to demonstrate on-chain data fetching using public JSON-RPC providers.

The endpoint returns blockchain data as JSON and logs the result to the console.

## Endpoint

- `GET /api/BanuApiTest`

This route is implemented in `src/index.js` and should return a JSON response containing the fetched data.

## What it does

- Connects to a supported chain using the existing RPC helper.
- Queries a public smart contract or chain data point.
- Returns the response as JSON.
- Prints the fetched payload to the server console.

## Run locally

```bash
npm install
npm run dev
```

The server uses the existing project setup and typically starts on `http://localhost:3001`.

## Project structure

- `src/index.js` - main server and API route definitions
- `src/config/getContract.js` - RPC helper and contract interaction utilities
- `routes/` - route implementations
- `utils/` - helper functions and stats utilities

