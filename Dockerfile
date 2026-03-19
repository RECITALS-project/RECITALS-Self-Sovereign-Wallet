FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* tsconfig.json ./
RUN npm ci

# Copy source code and supporting files
COPY src ./src
COPY scripts ./scripts
COPY didMethods ./didMethods
COPY openapi.yaml ./openapi.yaml
COPY schemas ./schemas

# Build TypeScript to dist/ so runtime doesn't depend on ts-node/esm
RUN npm run build

# Default environment (can be overridden by docker-compose / CI)
ENV NODE_ENV=production

# Default command starts the shared service; other services override this
CMD ["npm", "run", "start:shared"]

