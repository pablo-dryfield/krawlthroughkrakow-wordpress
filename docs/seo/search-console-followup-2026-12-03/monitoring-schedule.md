# Verified local schedule

Captured on 3 December 2026. This is retained evidence; future runs and product-media changes are not implied.

```json
{
  "verifiedOn": "2026-12-03",
  "scheduler": "Windows Task Scheduler on owner computer",
  "selfCheck": {
    "passed": true,
    "lastTaskResult": 0,
    "networkRequests": 0
  },
  "tasks": [
    {
      "taskName": "KTK-GSC-ReadOnly-20261210",
      "scheduledUtc": "2026-12-10T08:00:00Z",
      "warsawTime": "2026-12-10 09:00 Europe/Warsaw",
      "startBoundary": "2026-12-10T09:00:00+01:00",
      "state": "Ready",
      "leastPrivilege": true,
      "interactiveLogon": true,
      "startWhenAvailable": true,
      "wakeComputer": false,
      "maxRuntime": "PT10M"
    },
    {
      "taskName": "KTK-GSC-ReadOnly-20261217",
      "scheduledUtc": "2026-12-17T08:00:00Z",
      "warsawTime": "2026-12-17 09:00 Europe/Warsaw",
      "startBoundary": "2026-12-17T09:00:00+01:00",
      "state": "Ready",
      "leastPrivilege": true,
      "interactiveLogon": true,
      "startWhenAvailable": true,
      "wakeComputer": false,
      "maxRuntime": "PT10M"
    }
  ],
  "dependencies": [
    "Computer must be on, signed in and online; no wake or elevated run.",
    "StartWhenAvailable permits a delayed capture. Actual capture and scheduled time are both recorded.",
    "Existing local Google connection and dependencies must remain available.",
    "No notification, indexing request, email or account setting change."
  ],
  "sourceSha256": "cb5871053aee6fd3fca6b7ec96e701e8568ee05f8e1013c97c606ad04c3b51c7"
}
```
