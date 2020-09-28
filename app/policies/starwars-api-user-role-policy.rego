package starwars_user_role

default allow = false


allow {
	input.headers.access_token = "123a"
}