
const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.sqsmfqu.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let booksCollection;
let borrowedBooksCollection;

async function run() {
  try {
    // await client.connect();
    const database = client.db("publicLibrary");
    booksCollection = database.collection("books");
    borrowedBooksCollection = database.collection("borrowedBooks");

    

    // Add Book
    app.post("/books", async (req, res) => {
      const result = await booksCollection.insertOne(req.body);
      res.send(result);
    });

    // Get All Books
    app.get("/books", async (req, res) => {
      const books = await booksCollection.find().toArray();
      res.send(books);
    });

    // Get Book by ID
    app.get("/books/:id", async (req, res) => {
      const id = req.params.id;
      const result = await booksCollection.findOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    // Update Book (PUT)
    app.put("/books/:id", async (req, res) => {
      const id = req.params.id;
      const updateDoc = { $set: req.body };
      const result = await booksCollection.updateOne({ _id: new ObjectId(id) }, updateDoc);
      res.send(result);
    });

    // Borrow a Book (decrease quantity)
    app.patch("/books/borrow/:id", async (req, res) => {
      const id = req.params.id;
      try {
        const result = await booksCollection.updateOne(
          { _id: new ObjectId(id), quantity: { $gt: 0 } },
          { $inc: { quantity: -1 } }
        );
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Borrow failed" });
      }
    });

    // Return Book (increase quantity)
    app.patch("/books/quantity/:id", async (req, res) => {
      const id = req.params.id;
      try {
        const result = await booksCollection.updateOne(
          { _id: new ObjectId(id) },
          { $inc: { quantity: 1 } }
        );
        res.send(result);
      } catch (error) {
        res.status(500).send({ error: "Return failed" });
      }
    });

    // Record a borrow
    app.post("/borrow", async (req, res) => {
      const borrow = {
        ...req.body,
        borrowedDate: new Date().toISOString().split("T")[0],
      };
      const result = await borrowedBooksCollection.insertOne(borrow);
      res.send(result);
    });

    // Get Borrowed Books by Email
    app.get("/borrowed", async (req, res) => {
      const email = req.query.email;
      if (!email) return res.status(400).send({ error: "Email is required" });

      const result = await borrowedBooksCollection.find({ userEmail: email }).toArray();
      res.send(result);
    });

    // Delete a borrowed record (Return)
    app.delete("/borrowed/:id", async (req, res) => {
      const id = req.params.id;
      const result = await borrowedBooksCollection.deleteOne({ _id: new ObjectId(id) });
      res.send(result);
    });

    console.log(" MongoDB Connected Successfully");
  } catch (err) {
    console.error(" Error:", err);
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send(" Library running smoothly");
});

app.listen(port, () => {
  console.log(` Library Server running on port ${port}`);
});
