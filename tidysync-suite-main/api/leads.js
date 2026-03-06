export default async function handler(req, res) {

  if (req.method === "POST") {

    const data = req.body

    console.log("Lead recibido:", data)

    return res.status(200).json({
      success: true
    })

  }

  res.status(405).json({ message: "Method not allowed" })

}