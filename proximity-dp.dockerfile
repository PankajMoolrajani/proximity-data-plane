# FROM docker:dind
FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
# RUN ./app/opa run --server 

# set service id and auth key
ENV VIRTUAL_SERVICE_ID=123
ENV VIRUTAL_SERVICE_AUTH_KEY=123

# pull configs
# run configUpdate.script

#start OPA and modSecurity server


#install modsecurity
# apt-get install modsecurity
# apt-get install -y apt-utils autoconf automake build-essential git libcurl4-openssl-dev libgeoip-dev liblmdb-dev libpcre++-dev libtool libxml2-dev libyajl-dev pkgconf wget zlib1g-dev
# git clone --depth 1 -b v3/master --single-branch https://github.com/SpiderLabs/ModSecurity

CMD ['/usr/bin', 'sleep', '216000']