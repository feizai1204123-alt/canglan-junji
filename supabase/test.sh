#!/usr/bin/env bash
# 用法: supabase/test.sh  —— 用 anon key 测试写入与"不可读"。会留下 device_id=TEST-* 的测试行。
URL=https://uxfyueebcughwaciqima.supabase.co
KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV4Znl1ZWViY3VnaHdhY2lxaW1hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUwMTM3MjEsImV4cCI6MjExMDU4OTcyMX0.0PpjPtcdiY91X9_FtLDcRJhv2lg1WwAL6orbekgltLc
NOW=$(date +%s000)
echo "events rpc:"; curl -s -o /dev/null -w "%{http_code}\n" -X POST "$URL/rest/v1/rpc/canglan_ingest_events?apikey=$KEY" -H 'Content-Type: application/json' -d "{\"app\":\"canglan-junji\",\"build\":\"test\",\"installId\":\"TEST-1\",\"events\":[{\"n\":1,\"e\":\"first_open\",\"t\":$NOW,\"s\":\"s1\",\"d\":{\"w\":800}},{\"n\":2,\"e\":\"stage_start\",\"t\":$NOW,\"s\":\"s1\",\"d\":{\"stage\":\"1-1\"}}]}"
echo "events rpc (retry same -> dedupe):"; curl -s -o /dev/null -w "%{http_code}\n" -X POST "$URL/rest/v1/rpc/canglan_ingest_events?apikey=$KEY" -H 'Content-Type: application/json' -d "{\"installId\":\"TEST-1\",\"events\":[{\"n\":1,\"e\":\"first_open\",\"t\":$NOW,\"s\":\"s1\",\"d\":{}}]}"
echo "feedback rpc:"; curl -s -o /dev/null -w "%{http_code}\n" -X POST "$URL/rest/v1/rpc/canglan_ingest_feedback?apikey=$KEY" -H 'Content-Type: application/json' -d '{"app":"canglan-junji","id":"fb-test1","device":"TEST-1","category":"bug","text":"测试反馈","contact":"","context":{"build":"test","ua":"curl","screen":"home"}}'
echo "read events (expect [] or 401/403):"; curl -s "$URL/rest/v1/canglan_events?select=*" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"; echo
echo "read feedback:"; curl -s "$URL/rest/v1/canglan_feedback?select=*" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"; echo
echo "oversize props (expect 4xx):"; curl -s -w " %{http_code}\n" -X POST "$URL/rest/v1/canglan_events?apikey=$KEY" -H 'Content-Type: application/json' -d "[{\"device_id\":\"TEST-2\",\"name\":\"x\",\"props\":{\"a\":\"$(head -c 5000 /dev/zero | tr '\0' a)\"}}]"
echo "delete attempt (expect nothing deleted):"; curl -s -w " %{http_code}\n" -X DELETE "$URL/rest/v1/canglan_events?device_id=eq.TEST-1" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"
echo "CORS preflight:"; curl -s -o /dev/null -D - -X OPTIONS "$URL/rest/v1/rpc/canglan_ingest_events" -H 'Origin: https://feizai1204123-alt.github.io' -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type' | grep -i "HTTP\|access-control"
