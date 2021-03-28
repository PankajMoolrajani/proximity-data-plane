package conpany_attribute_protection

default allow = false 


allow {
    endswith(input.req.path, input.req.headers.user.CompanyId)
}
