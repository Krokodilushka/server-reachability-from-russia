# Use WebAuthn passkeys for dashboard access

A new installation immediately offers WebAuthn enrollment to any visitor who can reach the dashboard. The first visitor to complete registration becomes the administrator. The application stores the verified passkey and closes initial enrollment in the same transaction.

The administrator can register additional passkeys after signing in. Each passkey has its own credential record and grants access to the same administrator account. Proton Pass can create and store these passkeys through its browser extension. The dashboard uses a stable HTTPS hostname because WebAuthn credentials are scoped to a relying party. [WebAuthn specification](https://www.w3.org/TR/webauthn-3/#relying-party-identifier) · [Proton Pass passkeys](https://proton.me/support/pass-use-passkeys)

A deployment operator can reset passkeys from the Docker host. The recovery command clears the administrator's passkeys and active sessions and reopens initial enrollment. Projects, settings, and check history remain available for the next administrator.
