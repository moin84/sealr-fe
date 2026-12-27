FROM node:26-alpine

RUN apk upgrade --no-cache && npm install -g npm@latest

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --cache /tmp/.npm && rm -rf /tmp/.npm

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
