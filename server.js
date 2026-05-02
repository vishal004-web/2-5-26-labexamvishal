const http = require("http");
const fs = require("fs");

const PORT = 3000;
const FILE = "data.json";

function readData() {
  try {
    const data = fs.readFileSync(FILE, "utf8");
    return JSON.parse(data || "[]");
  } catch (error) {
    return [];
  }
}

function writeData(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

function send(res, data, status = 200) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data, null, 2));
}

const server = http.createServer((req, res) => {
  const parts = req.url.split("/");
  const method = req.method;
  const id = Number(parts[2]);
  let students = readData();

  if (method === "GET" && (req.url === "/" || req.url === "/students")) {
    return send(res, students);
  }

  if (method === "GET" && req.url === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }

  if (method === "GET" && parts[1] === "students" && id) {
    const student = students.find((s) => s.id === id);
    return student
      ? send(res, student)
      : send(res, { message: "Student not found" }, 404);
  }

  let body = "";

  req.on("data", (chunk) => {
    body += chunk;
  });

  req.on("end", () => {
    try {
      body = body ? JSON.parse(body) : {};
    } catch (error) {
      return send(res, { message: "Invalid JSON data" }, 400);
    }

    if (method === "POST" && req.url === "/students") {
      const newStudent = {
        id: Date.now(),
        name: body.name,
        course: body.course
      };

      students.push(newStudent);
      writeData(students);
      return send(res, { message: "Student added", data: newStudent }, 201);
    }

    if (method === "PUT" && parts[1] === "students" && id) {
      const index = students.findIndex((s) => s.id === id);

      if (index === -1) {
        return send(res, { message: "Student not found" }, 404);
      }

      students[index] = {
        id: id,
        name: body.name,
        course: body.course
      };

      writeData(students);
      return send(res, { message: "Student updated", data: students[index] });
    }

    if (method === "PATCH" && parts[1] === "students" && id) {
      const index = students.findIndex((s) => s.id === id);

      if (index === -1) {
        return send(res, { message: "Student not found" }, 404);
      }

      students[index] = { ...students[index], ...body, id: id };
      writeData(students);
      return send(res, { message: "Student partially updated", data: students[index] });
    }

    if (method === "DELETE" && parts[1] === "students" && id) {
      const index = students.findIndex((s) => s.id === id);

      if (index === -1) {
        return send(res, { message: "Student not found" }, 404);
      }

      const deletedStudent = students[index];
      students.splice(index, 1);
      writeData(students);
      return send(res, { message: "Student deleted", data: deletedStudent });
    }

    return send(res, { message: "Invalid request" }, 400);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Server started at http://127.0.0.1:${PORT}`);
});
