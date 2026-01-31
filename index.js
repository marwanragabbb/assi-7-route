const express = require("express")
const mongoose = require("mongoose")

const app = express()
app.use(express.json())

mongoose.connect("mongodb://127.0.0.1:27017/assignment7")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err))

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: String,
  year: Number,
  genres: [String]
})

const Book = mongoose.model("Book", bookSchema)
const Author = mongoose.model("Author", new mongoose.Schema({ name: String }))
const Log = mongoose.model("Log", new mongoose.Schema({
  message: String,
  createdAt: Date
}), "logs")

app.post("/collection/books", async (req, res) => {
  try {
    await mongoose.connection.createCollection("books", {
      validator: {
        $jsonSchema: {
          bsonType: "object",
          required: ["title"],
          properties: {
            title: { bsonType: "string", minLength: 1 }
          }
        }
      }
    })
    res.json({ success: true })
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.post("/collection/authors", async (req, res) => {
  try {
    const author = await Author.create(req.body)
    res.json(author)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.post("/collection/logs/capped", async (req, res) => {
  try {
    await mongoose.connection.createCollection("logs", {
      capped: true,
      size: 1048576
    })
    res.json({ success: true })
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.post("/collection/books/index", async (req, res) => {
  try {
    await Book.collection.createIndex({ title: 1 })
    res.json({ success: true })
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.post("/books", async (req, res) => {
  try {
    const book = await Book.create(req.body)
    res.json(book)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.post("/books/batch", async (req, res) => {
  try {
    const books = await Book.insertMany(req.body)
    res.json(books)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.post("/logs", async (req, res) => {
  try {
    const log = await Log.create({ ...req.body, createdAt: new Date() })
    res.json(log)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.patch("/books/Future", async (req, res) => {
  try {
    const result = await Book.updateOne(
      { title: "Future" },
      { $set: { year: 2022 } }
    )
    res.json(result)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/title", async (req, res) => {
  try {
    const book = await Book.findOne({ title: req.query.title })
    res.json(book)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/year", async (req, res) => {
  try {
    const books = await Book.find({
      year: { $gte: +req.query.from, $lte: +req.query.to }
    })
    res.json(books)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/genre", async (req, res) => {
  try {
    const books = await Book.find({ genres: req.query.genre })
    res.json(books)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/skip-limit", async (req, res) => {
  try {
    const books = await Book.find()
      .sort({ year: -1 })
      .skip(2)
      .limit(3)
    res.json(books)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/year-integer", async (req, res) => {
  try {
    const books = await Book.find({ year: { $type: "int" } })
    res.json(books)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/exclude-genres", async (req, res) => {
  try {
    const books = await Book.find({
      genres: { $nin: ["Horror", "Science Fiction"] }
    })
    res.json(books)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.delete("/books/before-year", async (req, res) => {
  try {
    const result = await Book.deleteMany({
      year: { $lt: +req.query.year }
    })
    res.json(result)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/aggregate1", async (req, res) => {
  try {
    const result = await Book.aggregate([
      { $match: { year: { $gt: 2000 } } },
      { $sort: { year: -1 } }
    ])
    res.json(result)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/aggregate2", async (req, res) => {
  try {
    const result = await Book.aggregate([
      { $match: { year: { $gt: 2000 } } },
      { $project: { _id: 0, title: 1, author: 1, year: 1 } }
    ])
    res.json(result)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/aggregate3", async (req, res) => {
  try {
    const result = await Book.aggregate([{ $unwind: "$genres" }])
    res.json(result)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.get("/books/aggregate4", async (req, res) => {
  try {
    const result = await Book.aggregate([
      {
        $lookup: {
          from: "logs",
          localField: "title",
          foreignField: "message",
          as: "logs"
        }
      }
    ])
    res.json(result)
  } catch (e) {
    res.json({ error: e.message })
  }
})

app.listen(3000, () => {
  console.log("Server running on port 3000")
})

