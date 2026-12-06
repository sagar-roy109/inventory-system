import { Head, Link, usePage } from '@inertiajs/react';
import { PageHead, confirmDelete } from '../../Components/ui';
import { fdate } from '../../lib';

export default function UsersIndex({ users }) {
    const me = usePage().props.auth.user;

    return (
        <>
            <Head title="Admins" />
            <PageHead title="Admins">
                <Link className="btn primary" href="/users/create">
                    Add admin
                </Link>
            </PageHead>

            <p className="muted" style={{ marginTop: -8 }}>
                Everyone listed here can sign in and use every part of the system. Each sale, purchase and expense shows who recorded it.
            </p>

            <div className="card flush">
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Added</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u) => (
                                <tr key={u.id}>
                                    <td>
                                        {u.name} {u.id === me.id && <span className="badge ok">You</span>}
                                    </td>
                                    <td>{u.email}</td>
                                    <td>{fdate(u.created_at)}</td>
                                    <td className="num">
                                        <Link href={`/users/${u.id}/edit`}>Edit</Link>
                                        {u.id !== me.id && (
                                            <>
                                                {'  '}
                                                <button type="button" className="linkbtn" onClick={() => confirmDelete(`Remove ${u.name}? They will no longer be able to sign in.`, `/users/${u.id}`)}>
                                                    Remove
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
