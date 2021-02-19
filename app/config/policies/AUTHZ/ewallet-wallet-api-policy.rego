package ingress_ewallet_wallet_api

default allow=false 

allow {
  input.req.headers.user.role = "PRIMARY"
}

allow {
  endswith(input.req.path, input.req.headers.user.walletId)
}
