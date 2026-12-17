declare module 'fs-extra' {
    type CopyOptions = {
        filter?: (src: string) => boolean;
    };

    const fsExtra: {
        copySync: (src: string, dest: string, options?: CopyOptions) => void;
    };

    export default fsExtra;
}
