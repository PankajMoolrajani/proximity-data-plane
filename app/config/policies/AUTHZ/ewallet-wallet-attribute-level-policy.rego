package egress_ewallet_wallet_attri

default allow = true 

filteredTransactions [transactions] {
	allow == true
  	transactions := input.res.body.transactions[_]
    input.req.headers.user.walletId = input.res.body.id
}

filteredResponse = {"transactions": filteredTransactions}