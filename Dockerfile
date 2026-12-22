FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
COPY admin/package.json ./admin/

RUN npm install

COPY . .

RUN npm run build

ENV PORT=4000
EXPOSE 4000

CMD ["npm", "start"]
