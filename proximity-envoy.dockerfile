FROM envoyproxy/envoy-dev:latest
RUN apt-get update
# CMD /usr/local/bin/envoy -c /etc/front-envoy.yaml --service-cluster front-proxy