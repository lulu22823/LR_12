import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = 'https://zurwdxwlvbouijjtfcfg.supabase.co';
const supabaseKey = 'sb_publishable_sVUvI1UibS8d_b1aF-otcQ_GHLS13de';
const db = createClient(supabaseUrl, supabaseKey);

const status = document.querySelector('#status');
const list = document.querySelector('#components-list');
const searchInput = document.querySelector('#search-input');
const categoryFilter = document.querySelector('#category-filter');
const sortSelect = document.querySelector('#sort-select');
const authStatus = document.querySelector('#auth-status');
const authForms = document.querySelector('#auth-forms');
const userPanel = document.querySelector('#user-panel');
const adminPanel = document.querySelector('#admin-panel');
const formStatus = document.querySelector('#form-status');
const componentIdInput = document.querySelector('#component-id');
const saveButton = document.querySelector('#save-button');
const cancelButton = document.querySelector('#cancel-button');
const loginForm = document.querySelector('#login-form');
const loginEmail = document.querySelector('#login-email');
const loginPassword = document.querySelector('#login-password')
const logoutButton = document.querySelector('#logout-button')
const registerForm = document.querySelector('#register-form')
const registerEmail = document.querySelector('#register-email')
const registerPassword = document.querySelector('#register-password')
const userInfo = document.querySelector('#user-info')

let allComponents = [];
let isAdmin = false;

function setAdminState(value) {
    isAdmin = value
    adminPanel.hidden = !value
    if (value === false) {
        componentForm.reset()
        componentIdInput.value = ''
    }
}

async function updateAuthState() {
    setAdminState(false)
    userPanel.hidden = true
    authForms.hidden = true
    try {
        const {data, error} = await db.auth.getUser()
        if(error || !data.user) {
            authForms.hidden = false
            authStatus.textContent = 'Вхід не виконано...😭😭'
            return
        }
        authStatus.textContent = ''
        userInfo.textContent = `Ви увійшли як ${data.user.email}`
        userPanel.hidden = false
        const {data: adminData, error: adminError} = await db.rpc('check_admin')
        if (!adminError && adminData === true) {
            setAdminState(adminData)
        }
        else {
            setAdminState(false)
        }
    }
    catch {
        authStatus.textContent = ''
    }
    finally {
        await loadComponents();
    }
}


async function loadComponents() {
    status.textContent = 'Завантаження комплектуючих...';
    list.replaceChildren();

    const { data, error } = await db
        .from('pc_components')
        .select('id, name, category, price')
        .order('id', { ascending: true });

    if (error) {
        console.error('Помилка завантаження:', error);
        status.textContent = 'Не вдалося завантажити комплектуючі. Перевірте консоль браузера.';
        return;
    }

    if (data.length === 0) {
        status.textContent = 'У каталозі поки що немає жодної комплектуючої.';
        return;
    }

    for (const component of data) {
        const item = document.createElement('li');
        item.textContent = `${component.name} (${component.category}) – ${component.price} грн`;
        list.append(item);
    }

    allComponents = data;
    renderComponents();

    status.textContent = `Знайдено комплектуючих: ${data.length}`;
}

const componentForm = document.querySelector('#component-form');
const nameInput = document.querySelector('#name');
const categoryInput = document.querySelector('#category');
const priceInput = document.querySelector('#price');

function renderComponents() {
    list.replaceChildren();

    const searchQuery = searchInput.value.trim().toLowerCase()
    
    const filtered = allComponents.filter((component) => {
    return component.name.toLowerCase().includes(searchQuery) && 
    (categoryFilter.value === 'all' || component.category === categoryFilter.value)    
    })


    if (filtered.length === 0) {
        status.textContent = 'За вашим запитом нічого не знайдено.'
        return
    }

    if (sortSelect.value === 'price-asc') {
        filtered.sort((a, b) => {
            return a.price - b.price })
    }
    else if (sortSelect.value === 'price-desc') {
        filtered.sort((a, b) => {
            return b.price - a.price})
    }
    else if (sortSelect.value === 'name-asc') {
        filtered.sort((a, b) => {
            return  a.name.localeCompare(b.name, 'uk')})
    }

        for (const component of filtered) {
        const item = document.createElement('li');
        item.textContent = `${component.name} (${component.category}) – ${component.price} грн`;

        if (isAdmin === true) {
            const editButton = document.createElement('button')
            const deleteButton = document.createElement('button')
            editButton.textContent = 'Редагувати' 
            editButton.addEventListener('click',() => {
                startEditing(component);
            })
            deleteButton.textContent = 'Видалити'
            deleteButton.addEventListener('click', () => {
            deleteComponent(component.id);
            })
            item.append(' ', editButton, ' ', deleteButton)
        }
        list.append(item);
    }

    status.textContent = `Знайдено комплектуючих: ${filtered.length}`
}

function startEditing(component) {
    componentIdInput.value = component.id
    nameInput.value = component.name
    categoryInput.value = component.category
    priceInput.value = component.price
    saveButton.textContent = 'Зберегти'
    cancelButton.hidden = false
}

function resetForm() {
    componentForm.reset();
    componentIdInput.value = ''
    saveButton.textContent = 'Додати'
    cancelButton.hidden = true
}
cancelButton.addEventListener('click', resetForm)

async function deleteComponent(id) {
    if (!confirm('Видалити цю комплектуючу?')) {
        return
    }

    try {
        const { error } = await db
        .from('pc_components').delete().eq('id' , id)
        if (error) {
            formStatus.textContent = `Помилка видалення: ${error.message}`
        }
        else {
            await loadComponents()
        }
    }
    catch(error) {
        formStatus.textContent = 'Помилка'
    }
}

loginForm.addEventListener('submit', async(event) => {
    event.preventDefault();
    let email = loginEmail.value.trim()
    let password = loginPassword.value
    
    try {
        const {error} = await db.auth.signInWithPassword({email, password})
        if (error){
            authStatus.textContent = `${error.message}`
        }
        else {
            loginForm.reset()
            await updateAuthState()
        }
    } catch(error) {
        authStatus.textContent = 'Не вдалося виконати вхід..💔💔'
    }

})

logoutButton.addEventListener('click', async(event) => {
    event.preventDefault()
    try {
        const {error} = await db.auth.signOut()
        if (error) {
            authStatus.textContent = `${error.message}`
        }
        else {
            await updateAuthState()
        }
    } catch(error) {
        authStatus.textContent = 'Не вдалося виконати вихід..💔💔'
    }
})

registerForm.addEventListener('submit', async(event) => {
    event.preventDefault()
    let email = registerEmail.value.trim()
    let password = registerPassword.value
    try {
        const {error} = await db.auth.signUp({email, password})
        if (error) {
            authStatus.textContent = `${error.message}` 
        }
        else {
            registerForm.reset()
            await updateAuthState()
        }
    }
        catch (error){
            authStatus.textContent = 'Не вдалося виконати реєстрацію..💔💔'
        }
})

componentForm.addEventListener('submit', async(event) => {
    event.preventDefault()
    let name = nameInput.value.trim()
    let category = categoryInput.value.trim()
    let price = Number(priceInput.value)
    const id = componentIdInput.value
    try {
        let error;
        if(id) {

            ({ error } = await db.from('pc_components').update({name, category, price}).eq('id', id));
        }
        else {
            ({ error } = await db.from('pc_components').insert([{ name, category, price}]))
        }
        if(error) {
            formStatus.textContent = `${error.message}`

        }
        else {
            resetForm()
            formStatus.textContent = ''
            await loadComponents()
        }
    } catch (error) {
        formStatus.textContent = `${error.message}`
        await loadComponents();
    }
})

searchInput.addEventListener('input', renderComponents) 
categoryFilter.addEventListener('change', renderComponents)
sortSelect.addEventListener('change', renderComponents)

updateAuthState();