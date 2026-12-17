export default {
  layout: "project.njk",
  sheet: "projects",
  tags: [],
  eleventyComputed: {
    pageTitle: (data) => data.title,
    pageDescription: (data) => data.summary,
    ogSrc: (data) => data.cover,
    permalink: (data) => (data.published === false ? false : `/projeler/${data.page.fileSlug}/`),
  },
};
