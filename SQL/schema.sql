create table
    dishes (
        id bigint generated always as identity primary key,
        name text not null,
        day text not null,
        meal text not null,
        type text not null,
        description text,
        image text,
        special boolean default false
    );

alter table dishes enable row level security;

create policy "Anyone can read dishes" on dishes for
select
    using (true);

grant
select
    on dishes to anon,
    authenticated;

insert into
    dishes (name, day, meal, type, special)
values
    (
        'Aloo Paratha',
        'Mon',
        'Breakfast',
        'Vegetarian',
        false
    ),
    ('Curd', 'Mon', 'Breakfast', 'Vegetarian', false),
    ('Dal', 'Mon', 'Lunch', 'Vegetarian', false),
    ('Rice', 'Mon', 'Lunch', 'Vegetarian', false),
    ('Samosa', 'Mon', 'Snacks', 'Vegetarian', false),
    (
        'Paneer Butter Masala',
        'Mon',
        'Dinner',
        'Vegetarian',
        true
    ),
    ('Poha', 'Tue', 'Breakfast', 'Vegetarian', false),
    (
        'Chicken Curry',
        'Tue',
        'Dinner',
        'Non-Vegetarian',
        false
    ),
    ('Pasta', 'Wed', 'Lunch', 'Vegetarian', false),
    ('Gulab Jamun', 'Sun', 'Dinner', 'Dessert', false);

    create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  role text not null default 'student' check (role in ('student', 'admin'))
);

alter table profiles enable row level security;

create policy "Users can read their own profile"
  on profiles for select to authenticated
  using (auth.uid() = id);

grant select on profiles to authenticated;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

grant insert, update, delete on dishes to authenticated;

create policy "Admins can insert dishes"
  on dishes for insert to authenticated
  with check (public.is_admin());

create policy "Admins can update dishes"
  on dishes for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete dishes"
  on dishes for delete to authenticated
  using (public.is_admin());