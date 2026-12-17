# Reporting a security concern

Send a short description to <huykhue.professional@gmail.com> with the subject `[TIA MCP security]`. Keep sensitive details out of public issues, pull requests and screenshots.

Include the affected revision, operating system, Node.js version and TIA profile. Describe what you expected, what happened and whether the operation involved the offline runner, an MCP client or the Windows bridge. A small synthetic example is useful if you can reproduce the problem offline.

Do not send plant projects, proprietary XML, credentials, controller addresses, raw agent transcripts or backup archives. Do not reproduce a problem on a physical PLC or a production network.

## Boundaries to consider

- The offline CLI reads local files and can write reports. Review paths and use a disposable working directory for unfamiliar examples.
- An MCP client can request file and project changes. Review permissions and proposed writes before enabling tools. Treat reflection operations such as `set` and `invoke` as privileged.
- A passing simulator trace only covers the inputs and instructions tested. It does not establish safe behavior on a controller or authorize a download.
