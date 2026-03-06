export default function handler(req, res) {
  if (req.method === "POST") {
    console.log("BODY RECIBIDO:", req.body);
    return res.status(200).json({ message: "Lead recibido", data: req.body });
  } else {
    return res.status(405).json({ message: "Method not allowed" });
  }
}