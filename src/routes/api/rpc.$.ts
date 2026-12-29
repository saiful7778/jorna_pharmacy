import { createFileRoute } from "@tanstack/react-router";

import { getApiMessages } from "#/constant/apiMessage";
import { ApiResponseJson } from "#/helpers/ApiResponseJson";
import { getDb } from "#/lib/db.server";
import { getMail } from "#/lib/mail.server";
import { rpcHandler } from "#/oRPC/orpc.handler";

export const Route = createFileRoute("/api/rpc/$")({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const { response } = await rpcHandler.handle(request, {
          prefix: "/api/rpc",
          context: {
            reqHeaders: request.headers,
            db: getDb(),
            mail: getMail(),
            user: null,
            session: null,
            roles: [],
            permissions: [],
          },
        });

        return (
          response ??
          ApiResponseJson(false, getApiMessages().GENERAL.NOT_FOUND, null, 404)
        );
      },
    },
  },
});
