# FROM docker:dind
FROM ubuntu
RUN apt-get update
RUN apt-get install nodejs -y
RUN apt-get install npm -y
# RUN ./app/opa run --server 

# set service id and auth key
ENV VIRTUAL_SERVICE_ID=123
ENV VIRUTAL_SERVICE_AUTH_KEY=123
EXPOSE 8181
COPY app /app
WORKDIR /app/dp 
CMD ["chmod", "a+x", "/app/dp/*"]
ENTRYPOINT ["/usr/bin/node"]
CMD ["/app/dp/start.script.js"]
# ENTRYPOINT ["/bin/sh", "/app/dp/start.sh"]
# RUN sh /app/dp/start.sh
# CMD ['node', '/app/dp/start.script.js']
# ENTRYPOINT ["/app/dp/opa"]
# RUN nohup  
# RUN /app/dp/opa run --server --log-level debug /app/dp/policies/* >> /dev/null
# CMD ['run', '--server', "-a", "0.0.0.0:8081", '--log-level=debug', '/app/dp/policies/*']
# CMD ['/usr/bin', 'sleep', '216000']
# RUN chmod a+x /app/dp/*
# RUN /app/dp/start.sh
# ENTRYPOINT ["/app/dp/opa"]
# CMD ["run", "--server", "-a", "0.0.0.0:8081", "/app/dp/policies", "--log-level=debug"]