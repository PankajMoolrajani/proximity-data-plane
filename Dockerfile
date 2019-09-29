FROM envoyproxy/envoy
COPY ./config/envoy.yaml /etc/envoy/envoy.yaml
