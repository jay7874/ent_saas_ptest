FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN apk add --no-cache curl

EXPOSE 5000

CMD ["sh", "-c", "npm run migrate && npm run dev"]
