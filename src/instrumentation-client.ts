import { initBotId } from "botid/client/core";

initBotId({ protect: [{ path: "/api/avatar", method: "POST" }] });
