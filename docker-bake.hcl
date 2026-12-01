variable "IMAGE_BASE" {
  default = "server-reachability-from-russia"
}

variable "IMAGE_VERSION" {
  default = "local"
}

group "default" {
  targets = ["monitor", "file"]
}

target "monitor" {
  context = "."
  target = "monitor"
  tags = ["${IMAGE_BASE}-monitor:${IMAGE_VERSION}"]
}

target "file" {
  context = "."
  target = "file"
  tags = ["${IMAGE_BASE}-file:${IMAGE_VERSION}"]
}
