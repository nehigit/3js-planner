// metres with up to two decimals, always with a dot as the decimal separator (in every language)
export function formatMetres(value) {
    return value.toFixed(2).replace(/\.?0+$/, '')
}
