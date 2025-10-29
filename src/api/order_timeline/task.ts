#!/usr/bin/env -S deno run -A
import { orderTimelineFetch } from "./index.ts";

Deno.serve(orderTimelineFetch);
