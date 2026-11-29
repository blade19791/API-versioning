export const getUser = (req, res) => {
  const user = {
    user: {
      id: 1,
      name: "John Doe",
    },
  };

  return res.status(200).json(user);
};
