$calls.Add("$args")
if ("$args" -eq 'devices' -and $mode -eq 'USB') { "TEST device" }
if ("$args" -like '*get-state') { 'device' }
if ("$args" -like '*reverse --list') { 'mock tcp:3100 tcp:3100' }
