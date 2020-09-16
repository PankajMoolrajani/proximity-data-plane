# FROM docker:dind
FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
# RUN ./app/opa run --server 

# set service id and auth key
ENV VIRTUAL_SERVICE_ID=123
ENV VIRUTAL_SERVICE_AUTH_KEY=123

COPY app /app
WORKDIR /app/dp 
CMD ["chmod", "+x", "/app/dp/start.script.js"]
RUN node start.script.js
CMD ["chmod", "+x", "/app/dp/start.script.js"]
# CMD ['node', '/app/dp/start.script.js']
# RUN ./opa run --server --log-level debug /app/dp/policies/*
CMD ['./opa', 'run', '--server', '/app/dp/policies/*']
CMD ['/usr/bin', 'sleep', '216000']