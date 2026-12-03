# Sanitized live baseline

Captured on 3 December 2026. This is retained evidence; future runs and product-media changes are not implied.

```json
{
  "capturedAt": "2026-12-03T11:09:10.045Z",
  "scheduledFor": null,
  "property": "https://krawlthroughkrakow.com/",
  "reportingTimezone": "America/Los_Angeles",
  "accountWrites": 0,
  "limits": [
    "API does not expose account-wide Pages totals, Manual Actions, Security issues, Host status or field Core Web Vitals.",
    "Search performance is observational; seasonality, recrawling and reporting lag prevent attributing changes to one release.",
    "Latest returned final date may omit newer days with zero data."
  ],
  "sitemaps": [
    {
      "path": "https://krawlthroughkrakow.com/sitemap-ktk.xml",
      "lastSubmitted": "2026-12-03T02:49:58.786Z",
      "lastDownloaded": "2026-12-03T02:50:00.652Z",
      "isPending": false,
      "errors": "0",
      "warnings": "0",
      "contents": [
        {
          "type": "web",
          "submitted": "123"
        }
      ]
    }
  ],
  "children": [
    {
      "path": "https://krawlthroughkrakow.com/sitemap-ktk-content.xml",
      "lastSubmitted": null,
      "lastDownloaded": "2026-12-03T02:52:38.819Z",
      "isPending": false,
      "errors": "0",
      "warnings": "0",
      "contents": [
        {
          "type": "web",
          "submitted": "116"
        }
      ]
    },
    {
      "path": "https://krawlthroughkrakow.com/sitemap-ktk-storefront.xml",
      "lastSubmitted": null,
      "lastDownloaded": "2026-12-03T02:55:51.204Z",
      "isPending": false,
      "errors": "0",
      "warnings": "0",
      "contents": [
        {
          "type": "web",
          "submitted": "7"
        }
      ]
    }
  ],
  "inspections": {
    "/": {
      "verdict": "PASS",
      "coverageState": "Submitted and indexed",
      "robotsTxtState": "ALLOWED",
      "indexingState": "INDEXING_ALLOWED",
      "lastCrawlTime": "2026-12-01T01:06:28Z",
      "pageFetchState": "SUCCESSFUL",
      "googleCanonical": "https://krawlthroughkrakow.com/",
      "userCanonical": "https://krawlthroughkrakow.com/"
    },
    "/pub-crawl-jobs/": {
      "verdict": "PASS",
      "coverageState": "Submitted and indexed",
      "robotsTxtState": "ALLOWED",
      "indexingState": "INDEXING_ALLOWED",
      "lastCrawlTime": "2026-12-02T16:40:50Z",
      "pageFetchState": "SUCCESSFUL",
      "googleCanonical": "https://krawlthroughkrakow.com/pub-crawl-jobs/",
      "userCanonical": "https://krawlthroughkrakow.com/pub-crawl-jobs/"
    },
    "/store2/pub-crawl-28/": {
      "verdict": "PASS",
      "coverageState": "Submitted and indexed",
      "robotsTxtState": "ALLOWED",
      "indexingState": "INDEXING_ALLOWED",
      "lastCrawlTime": "2026-11-21T17:06:26Z",
      "pageFetchState": "SUCCESSFUL",
      "googleCanonical": "https://krawlthroughkrakow.com/store2/pub-crawl-28/",
      "userCanonical": "https://krawlthroughkrakow.com/store2/pub-crawl-28/"
    },
    "/store2/nye-pub-crawl-32/": {
      "verdict": "NEUTRAL",
      "coverageState": "URL is unknown to Google",
      "robotsTxtState": "ROBOTS_TXT_STATE_UNSPECIFIED",
      "indexingState": "INDEXING_STATE_UNSPECIFIED",
      "lastCrawlTime": null,
      "pageFetchState": "PAGE_FETCH_STATE_UNSPECIFIED",
      "googleCanonical": null,
      "userCanonical": null
    },
    "/home/": {
      "verdict": "NEUTRAL",
      "coverageState": "Not found (404)",
      "robotsTxtState": "ALLOWED",
      "indexingState": "INDEXING_STATE_UNSPECIFIED",
      "lastCrawlTime": "2026-11-19T19:12:02Z",
      "pageFetchState": "NOT_FOUND",
      "googleCanonical": null,
      "userCanonical": null
    },
    "/apply/": {
      "verdict": "NEUTRAL",
      "coverageState": "Not found (404)",
      "robotsTxtState": "ALLOWED",
      "indexingState": "INDEXING_STATE_UNSPECIFIED",
      "lastCrawlTime": "2026-07-25T17:33:16Z",
      "pageFetchState": "NOT_FOUND",
      "googleCanonical": null,
      "userCanonical": null
    }
  },
  "latestReturnedFinalDate": "2026-12-01",
  "performance": {
    "current": {
      "startDate": "2026-11-04",
      "endDate": "2026-12-01",
      "metrics": {
        "available": true,
        "clicks": 873,
        "impressions": 47642,
        "ctr": 0.018324167751143948,
        "position": 9.732693841568365
      }
    },
    "previous": {
      "startDate": "2026-10-07",
      "endDate": "2026-11-03",
      "metrics": {
        "available": true,
        "clicks": 972,
        "impressions": 44791,
        "ctr": 0.021700788104753187,
        "position": 9.242437096738184
      }
    },
    "afterDeliveryDataAvailable": false,
    "interpretation": "Rolling periods include pre-release data; this is not a controlled before/after experiment."
  },
  "http": {
    "/sitemap-ktk.xml": {
      "status": 200,
      "contentType": "application/xml; charset=UTF-8",
      "location": null
    },
    "/sitemap-ktk-content.xml": {
      "status": 200,
      "contentType": "application/xml; charset=UTF-8",
      "location": null
    },
    "/sitemap-ktk-storefront.xml": {
      "status": 200,
      "contentType": "application/xml; charset=UTF-8",
      "location": null
    },
    "/home/": {
      "status": 301,
      "contentType": "text/html; charset=UTF-8",
      "location": "https://krawlthroughkrakow.com/"
    },
    "/apply/": {
      "status": 301,
      "contentType": "text/html; charset=UTF-8",
      "location": "https://krawlthroughkrakow.com/pub-crawl-jobs/"
    },
    "/": {
      "status": 200,
      "contentType": "text/html; charset=UTF-8",
      "location": null
    },
    "/pub-crawl-jobs/": {
      "status": 200,
      "contentType": "text/html; charset=UTF-8",
      "location": null
    }
  },
  "configurationChecksPass": true
}
```
