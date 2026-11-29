export const getUser = (req, res) => {
  const acceptHeader = req.get("Accept");

  if (acceptHeader === "application/vnd.api.v1+json") {
    const user = {
      id: 1,
      name: "John Doe",
    };

    return res.status(200).json(user);
  }

  if (acceptHeader === "application/vnd.api.v2+json") {
    const user = {
      user: {
        id: 1,
        name: "John Doe",
        email: "John@gmail.com",
      },
    };

    return res.status(200).json(user);
  }

  return res.status(406).json({
    message:
      "Not Acceptable. Please specify a valid version in the Accept header.",
  });
};
