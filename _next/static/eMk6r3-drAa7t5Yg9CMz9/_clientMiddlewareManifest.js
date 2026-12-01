self.__MIDDLEWARE_MATCHERS = [
  {
    "regexp": "^\\/triplen(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!_next\\/|login|auth|.*\\..*).*))(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$",
    "originalSource": "/((?!_next/|login|auth|.*\\..*).*)"
  }
];self.__MIDDLEWARE_MATCHERS_CB && self.__MIDDLEWARE_MATCHERS_CB()