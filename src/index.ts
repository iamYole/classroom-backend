import express from "express";

const app = express();
const port = 8000;

app.use(express.json());

app.get("/", (_request, response) => {
  response.json({ message: "Hello from the classroom API!" });
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});
