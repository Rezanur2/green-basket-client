import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins"

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
          defaultValue: "CUSTOMER",
          input: true,
        },
        managerStatus: {
          type: "string",
          required: false,
          defaultValue: null,
          input: false,
        },
        assignedStoreId: {
          type: "string",
          required: false,
          defaultValue: null,
          input: false,
        },
      },
    }),
  ],
})
