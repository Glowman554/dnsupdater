FROM glowman554/deno

WORKDIR /build
COPY . .
RUN deno compile -A index.ts

WORKDIR /srv
RUN mv /build/build dnsupdater

ENTRYPOINT [ "/srv/dnsupdater", "/srv/index.ts" ]
