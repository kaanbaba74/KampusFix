// "$ACTION" ile başlayanlar Next.js'in kendi form alanlarıdır; geri kalan her alan denetlenmek üzere kalır.
export const fieldsOf = (formData: FormData) =>
  Object.fromEntries([...formData].filter(([name]) => !name.startsWith("$ACTION")));
