#!/usr/bin/env node
import { start } from "../src/server.js";
import pack from "../src/tob.js";
await start(pack);
