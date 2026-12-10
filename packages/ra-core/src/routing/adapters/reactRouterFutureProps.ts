// Silences react-router v6 deprecation warnings. Passed as spread props
// because react-router v7 types no longer have the future prop.
export const routerProviderFutureProps = {
    future: { v7_startTransition: false, v7_relativeSplatPath: false },
};
