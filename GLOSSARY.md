# Server Reachability from Russia

This project measures whether a file can be downloaded from a server through Russian provider networks and locations outside Russia.

## Language

**Project**

A server monitoring configuration with one download target, a schedule, selected probe locations, and Telegram recipients.

**Download Target**

The public HTTP or HTTPS URL of the file used to measure reachability. It can use a domain name or an IP address.

**Probe Location**

The network from which a download is attempted, identified by country and, where specified, internet provider.

**Control Location**

A probe location outside Russia used to compare results for the same download target.

**Check Pass**

A round of checks for the projects that are due at the same minute boundary.

**Check Run**

One project's set of parallel download attempts from its selected probe locations.

**Expected SHA-256**

The configured fingerprint of the complete file used to verify a download.

**File Metadata**

Information published by a file server about the file it serves, including the file's SHA-256 fingerprint.

**Probe Result**

The outcome of one download attempt from one probe location, including how much of the file arrived.

**Telegram Recipient**

A Telegram destination selected to receive alerts from one or more projects.

**Initial Setup**

The enrollment window for the first administrator passkey on a new dashboard or after an operator resets the passkeys.
