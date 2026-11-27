class Cleaner {
    // Возвращает целое положительное число
    static int(data) {
        const num = parseInt(data);
        return isNaN(num) || num < 0 ? 0 : num;
    }

    // Возвращает целое число (может быть отрицательным)
    static uint(data) {
        const num = parseInt(data);
        return isNaN(num) ? 0 : num;
    }

    // Возвращает строку без крайних пробелов и очищенную от HTML-тегов
    static str(data) {
        if (data === null || data === undefined) {
            return '';
        }
        // Удаляем HTML-теги
        let clean = String(data).replace(/<[^>]*>/g, '');
        // Удаляем крайние пробелы
        clean = clean.trim();
        return clean;
    }

    // Возвращает строку в одинарных кавычках с экранированием
    static quote(data) {
        const clean = Cleaner.str(data);
        // Экранируем одинарные кавычки (заменяем ' на \')
        const escaped = clean.replace(/'/g, "\\'");
        return `'${escaped}'`;
    }
}

module.exports = Cleaner;