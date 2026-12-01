FROM node@sha256:cc20f01f0ea153efb1ec65804424f45637920784bba93874171d228c386fcb5f
WORKDIR /opt/tools
RUN npm install --ignore-scripts --no-audit --no-fund --save-exact groma.md@0.8.0 @groma/scanner-typescript@0.2.6 playwright-core@1.55.0 @sparticuz/chromium@140.0.0 && npm cache add typescript@5.9.3 --cache /opt/npm-cache && chmod -R a+rX /opt/npm-cache
ENV PATH=/opt/tools/node_modules/.bin:$PATH HOME=/tmp/loom-home
WORKDIR /loom
