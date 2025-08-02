# CFDemo

CFDemo is a demonstration project for managing contracts.  
This repository contains source code, configuration files, and sample data to help you get started.

## Prerequisites

- [Visual Studio Code](https://code.visualstudio.com/) or another compatible IDE
- [Node](https://nodejs.org/en)
- [Python](https://www.python.org/)
- Git (optional, for cloning the repository)
- Docker Desktop (optional, for running the db and backend in docker containers)

## Setup Instructions

1. **Clone the Repository**
   ```sh
   git clone <repo url>
   cd CFDEMO
   ```

2. **Update Configuration**
   - 

3. **Apply Database Migrations** (if applicable)
  

5. **Run the Application**
   - Create network in docker for access each container hosted service with other using command 'docker network create cfnw' once for setup.
   - Navigate to folder CFsrc/dockercontainers and run command 'docker-compose up -d' for making the databases and backend up and running
   - Navigate to folder CFsrc/frontend and run command 'npm install' and then 'npm run dev' for making client application running in local.
   

6. **Access the Application**
   - Open your browser and navigate to `http://localhost:3000` (or the port specified in your configuration).

## Running Tests


## Project Structure

- `/backend` - For backend Fast API
- `/frontend` - For UI in react
- `/dockercontainers` - For application specific docker containers

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## License

[MIT](LICENSE)

---

*Replace placeholders (e.g., repository URL, project purpose) with your actual