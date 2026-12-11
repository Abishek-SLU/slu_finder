# SLU Finder - Frontend Application

## Project Overview

SLU Finder is a student networking application developed
to help Saint Louis University students discover other
students with similar interests, make connections and
communicate through private messages.

This project was developed as part of CSCI 5360 -
Web Technologies, Fall 2026.

**Developer:** Abishek Arivudainambi

**University:** Saint Louis University

## Technology Stack

| Technology    | Purpose                 |
| ------------- | ----------------------- |
| React Native  | Cross-platform frontend |
| Expo SDK 58   | Application development |
| TypeScript    | Type-safe programming   |
| Expo Router   | Application navigation  |
| React Context | State management        |
| REST API      | Backend communication   |
| JWT           | Authentication          |
| Vercel        | Web deployment          |

## Main Features

- Student registration and email OTP verification
- Student login
- Profile creation and editing
- Interest selection
- Student discovery
- Interest-based match percentage
- Friend requests
- Connection management
- Private messaging
- Duplicate message prevention
- Profile visibility management
- Block and unblock students
- Report inappropriate users
- Account deletion
- Responsive web interface

## System Architecture

```text
React Native / Expo
        |
   Expo Router
        |
Screens and Components
        |
 React Context and Hooks
        |
    Service Layer
        |
      REST API
        |
Spring Boot Backend
        |
   MySQL Database
```

## Project Structure

```text
slu_finder/
├── assets/
├── scripts/
├── src/
│   ├── app/
│   ├── components/
│   ├── constants/
│   ├── context/
│   ├── hooks/
│   ├── services/
│   └── theme/
├── app.json
├── package.json
├── package-lock.json
├── tsconfig.json
├── vercel.json
└── README.md
```

## Installation

### Prerequisites

- Node.js compatible with Expo SDK 58
- npm
- Git
- VS Code or another editor
- Running SLU Finder backend

### Clone the Repository

```bash
git clone -b features/production_deployment https://github.com/Abishek-SLU/slu_finder.git

cd slu_finder
```

### Install Dependencies

```bash
npm ci
```

### Configure the Backend URL

For local development:

```properties
EXPO_PUBLIC_API_URL=http://localhost:8080
```

For production:

```properties
EXPO_PUBLIC_API_URL=https://slufinderapi-production.up.railway.app
```

Do not include confidential credentials in frontend
environment variables.

## Run the Application

### Web

```bash
npm run web
```

The development application is available at:

http://localhost:8081

### Android

```bash
npm run android
```

### iOS

```bash
npm run ios
```

Android and iOS execution requires a compatible
device, simulator or emulator.

## Authentication

The frontend communicates with the Spring Boot
backend using REST API requests.

After successful login, the JWT access token is
used to authenticate protected API requests.

Authentication state is managed using React Context.
The backend remains responsible for JWT validation
and access control.

## Student Matching

Student recommendations are calculated by the backend
using the Weighted Jaccard similarity algorithm.

The frontend displays student profiles, shared
interests and match percentages returned by the API.

## Messaging

Connected students can communicate using private
messages. Message updates use polling.

Client-generated UUIDs support duplicate message
prevention during request retries.

## Testing

TypeScript validation:

```bash
npx tsc --noEmit
```

Run frontend unit tests:

```bash
node --test scripts/*.test.cjs
```

The test scripts cover authentication, friend requests,
messaging and student safety behavior.

## Production Build

```bash
npx expo export --platform web
```

The generated web application is stored in:

dist/

## Web Routing

The application uses Expo single-page web output.

Authentication is restored before protected screens
are mounted.

Vercel routing configuration supports directly opening
and refreshing application routes such as /student-home.

## Deployment

- Frontend: Vercel
- Backend: Railway
- Database: MySQL on Railway

Live Application:

https://slufinder.vercel.app

Backend API:

https://slufinderapi-production.up.railway.app

## Known Limitations

- The application is an academic prototype.
- Matching evaluation uses synthetic student data.
- Messaging uses polling instead of WebSockets.
- Native mobile deployment requires additional testing.
- Gmail OAuth production configuration requires
  further work for long-term email verification.

## Backend Repository

https://github.com/Abishek-SLU/slu_finder_api

## Author

Abishek Arivudainambi

MS in Computer Science

Saint Louis University

CSCI 5360 - Web Technologies

Fall 2026
