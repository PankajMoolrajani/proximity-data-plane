package starwars_user_role

default allow = false


allow {
	input.baseUrl = "/starwars/people"
    input.body.access_token = "123a"
    input.headers.access_token = "abc"
    input.headers.user.role = "starwars_fan"
}